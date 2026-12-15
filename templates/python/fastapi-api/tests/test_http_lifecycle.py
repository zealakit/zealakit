from typing import Annotated

import pytest
from fastapi import APIRouter, Depends
from fastapi.testclient import TestClient

from app.main import create_app
from app.presentation.http.dependencies import Actor, require_actor, require_roles
from app.presentation.http.errors import AppError
from app.presentation.http.schemas import ApiResponse, StrictRequestModel, parse_id_param


class _CreateOrderInput(StrictRequestModel):
    name: str


def _verify_token(token: str) -> Actor | None:
    if token == "admin-token":
        return Actor(id="u-1", roles=("admin",))
    return None


def _build_test_client() -> TestClient:
    app = create_app()
    router = APIRouter(prefix="/api/v1")
    actor_dep = require_actor(_verify_token)
    admin_dep = require_roles(actor_dep, "admin")

    @router.post(
        "/orders",
        status_code=201,
        response_model=ApiResponse[_CreateOrderInput],
        response_model_exclude_none=True,
    )
    def create_order(
        payload: _CreateOrderInput,
        _actor: Annotated[Actor, Depends(admin_dep)],
    ) -> ApiResponse[_CreateOrderInput]:
        return ApiResponse(data=payload)

    @router.get(
        "/orders/{order_id}",
        response_model=ApiResponse[dict[str, str]],
        response_model_exclude_none=True,
    )
    def get_order(order_id: str) -> ApiResponse[dict[str, str]]:
        valid_id = parse_id_param(order_id, "order_id")
        return ApiResponse(data={"id": valid_id}, meta={"total": 1})

    @router.get("/conflict")
    def conflict() -> None:
        raise AppError(409, "ORDER_CONFLICT", "Order already exists")

    @router.get("/boom")
    def boom() -> None:
        raise RuntimeError("secret db password")

    app.include_router(router)
    return TestClient(app, raise_server_exceptions=False)


def test_request_id_sanitization_and_success_envelope() -> None:
    client = _build_test_client()
    res = client.get("/api/v1/orders/ord_1", headers={"X-Request-ID": "req-123"})
    assert res.status_code == 200
    assert res.headers["X-Request-ID"] == "req-123"
    assert res.json() == {"success": True, "data": {"id": "ord_1"}, "meta": {"total": 1}}

    bad_id = client.get("/api/v1/orders/ord_1", headers={"X-Request-ID": "bad id/spaces"})
    assert bad_id.headers["X-Request-ID"] != "bad id/spaces"


def test_auth_and_strict_validation() -> None:
    client = _build_test_client()
    unauth = client.post("/api/v1/orders", json={"name": "Order A"})
    assert unauth.status_code == 401

    extra = client.post(
        "/api/v1/orders",
        headers={"Authorization": "Bearer admin-token"},
        json={"name": "Order A", "extra": 1},
    )
    assert extra.status_code == 422
    assert extra.json()["code"] == "VALIDATION_ERROR"

    created = client.post(
        "/api/v1/orders",
        headers={"Authorization": "Bearer admin-token"},
        json={"name": "  Order A  "},
    )
    assert created.status_code == 201
    assert created.json() == {"success": True, "data": {"name": "Order A"}}


def test_error_envelopes_fail_closed_and_handle_404(monkeypatch: pytest.MonkeyPatch) -> None:
    client = _build_test_client()

    not_found = client.get("/missing")
    assert not_found.status_code == 404
    assert not_found.json()["code"] == "NOT_FOUND"

    conflict = client.get("/api/v1/conflict")
    assert conflict.status_code == 409
    assert conflict.json()["code"] == "ORDER_CONFLICT"

    monkeypatch.delenv("APP_ENV", raising=False)
    boom = client.get("/api/v1/boom")
    assert boom.status_code == 500
    body = boom.json()
    assert body["success"] is False
    assert body["code"] == "INTERNAL_SERVER_ERROR"
    assert body["details"] is None

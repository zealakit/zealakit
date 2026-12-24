class StepLimitExceeded(RuntimeError):
    pass


class StepTimeoutExceeded(RuntimeError):
    pass


def assert_step_budget(step_count: int, max_steps: int) -> None:
    if step_count >= max_steps:
        raise StepLimitExceeded(f"Exceeded max_steps={max_steps}")


def assert_time_budget(elapsed_ms: float, max_elapsed_ms: float) -> None:
    if elapsed_ms > max_elapsed_ms:
        raise StepTimeoutExceeded(f"Exceeded max_elapsed_ms={max_elapsed_ms}")

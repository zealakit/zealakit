class StepLimitExceeded(RuntimeError):
    pass


def assert_step_budget(step_count: int, max_steps: int) -> None:
    if step_count >= max_steps:
        raise StepLimitExceeded(f"Exceeded max_steps={max_steps}")

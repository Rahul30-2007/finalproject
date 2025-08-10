# app/utils/rate_limit.py

import time
from functools import wraps

def rate_limited(calls_per_second: float):
    """
    Decorator to rate limit function calls.
    Example: @rate_limited(2) → max 2 calls per second.
    """
    min_interval = 1.0 / calls_per_second
    last_time_called = [0.0]  # Mutable so inner function can modify it

    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            elapsed = time.time() - last_time_called[0]
            wait_for = min_interval - elapsed
            if wait_for > 0:
                time.sleep(wait_for)
            result = func(*args, **kwargs)
            last_time_called[0] = time.time()
            return result
        return wrapper
    return decorator

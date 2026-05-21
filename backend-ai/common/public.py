# app/common/public.py
from typing import Callable
from fastapi.routing import APIRoute


def public(func):
    """Decorator to mark endpoints as public (no authentication required)"""
    func._is_public = True
    return func


def is_public_endpoint(func) -> bool:
    """Check if endpoint is marked as public"""
    return getattr(func, '_is_public', False)

"""A reading list. Real projects have more files, but Hemowind works the same way in them."""
import sys
from pathlib import Path

from django.conf import settings
from django.core.management import execute_from_command_line
from django.shortcuts import render
from django.urls import path

HERE = Path(__file__).parent

if not settings.configured:
    settings.configure(
        DEBUG=True,
        SECRET_KEY="only-for-this-example",
        ROOT_URLCONF=__name__,
        INSTALLED_APPS=["django.contrib.staticfiles"],
        TEMPLATES=[{"BACKEND": "django.template.backends.django.DjangoTemplates", "DIRS": [HERE / "templates"]}],
        STATIC_URL="static/",
        STATICFILES_DIRS=[HERE / "static"],
    )

BOOKS = [
    {"title": "The Left Hand of Darkness", "author": "Ursula K. Le Guin", "done": True},
    {"title": "My Name Is Red", "author": "Orhan Pamuk", "done": False},
    {"title": "Kindred", "author": "Octavia E. Butler", "done": False},
]


def index(request):
    return render(request, "index.html", {"books": BOOKS})


urlpatterns = [path("", index)]

if __name__ == "__main__":
    execute_from_command_line(sys.argv)

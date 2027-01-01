# Django

A reading list, with one view, one template and static files.

```sh
pip install -r requirements.txt
hemowind -i app.css -o static/app.css --watch
```

And in another terminal:

```sh
python manage.py runserver
```

Then open http://localhost:8000. Run Hemowind once before the server, because Django looks for `static/` when it starts.

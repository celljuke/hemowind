# Rails

A recipe box with one controller and one view. The CSS goes to `app/assets/builds`, where the asset pipeline finds it.

```sh
bundle install
hemowind -i app.css -o app/assets/builds/app.css --watch
```

And in another terminal:

```sh
bundle exec puma
```

Then open http://localhost:9292.

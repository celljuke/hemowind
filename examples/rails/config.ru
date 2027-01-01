# A recipe box. Real apps have more files, but Hemowind works the same way in them.
require "action_controller/railtie"
require "propshaft"

class Recipes < Rails::Application
  config.root = __dir__
  config.load_defaults 8.0
  config.eager_load = false
  config.consider_all_requests_local = true
  config.secret_key_base = "only-for-this-example"
  config.hosts.clear
  routes.append { root "recipes#index" }
end

Recipes.initialize!
run Recipes

class RecipesController < ActionController::Base
  def index
    @recipes = { "Lentil soup" => 35, "Stuffed peppers" => 70, "Flatbread" => 20 }
  end
end

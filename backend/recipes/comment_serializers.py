from rest_framework import serializers

from .models import Comment, Recipe, RecipeIngredient


class CommentSerializer(serializers.ModelSerializer):
    """Serializer for recipe comments and 1-5 star ratings."""

    author_name = serializers.CharField(source='author.username', read_only=True)
    author_full_name = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = (
            'id',
            'recipe',
            'author',
            'author_name',
            'author_full_name',
            'body',
            'rating',
            'created_at',
        )
        read_only_fields = ('id', 'recipe', 'author', 'author_name', 'author_full_name', 'created_at')

    def get_author_full_name(self, obj):
        full = f'{obj.author.first_name} {obj.author.last_name}'.strip()
        return full or obj.author.username

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value


class RecipeIngredientDetailSerializer(serializers.ModelSerializer):
    """Serializer for ingredients linked to a recipe with quantity and unit."""

    ingredient_name = serializers.CharField(source='ingredient.name', read_only=True)

    class Meta:
        model = RecipeIngredient
        fields = ('id', 'ingredient', 'ingredient_name', 'quantity', 'unit')


class RelatedRecipeSummarySerializer(serializers.ModelSerializer):
    """Compact serializer for related recipes strip on the detail page."""

    category_name = serializers.CharField(source='category.name', read_only=True)
    avg_rating = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = (
            'id',
            'title',
            'image',
            'prep_time_minutes',
            'cook_time_minutes',
            'spice_level',
            'category_name',
            'avg_rating',
        )

    def get_avg_rating(self, obj):
        val = getattr(obj, 'avg_rating', None)
        return round(val, 1) if val is not None else 0.0


class RecipeDetailSerializer(serializers.ModelSerializer):
    """Full recipe serializer with nested ingredients, comments, and related recipes."""

    category_name = serializers.CharField(source='category.name', read_only=True)
    author_name = serializers.CharField(source='author.username', read_only=True)
    author_full_name = serializers.SerializerMethodField()
    recipe_ingredients = RecipeIngredientDetailSerializer(many=True, read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    avg_rating = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    related_recipes = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = (
            'id',
            'title',
            'description',
            'instructions',
            'prep_time_minutes',
            'cook_time_minutes',
            'servings',
            'spice_level',
            'region',
            'image',
            'category',
            'category_name',
            'author',
            'author_name',
            'author_full_name',
            'recipe_ingredients',
            'comments',
            'avg_rating',
            'comment_count',
            'related_recipes',
            'created_at',
            'updated_at',
        )

    def get_author_full_name(self, obj):
        full = f'{obj.author.first_name} {obj.author.last_name}'.strip()
        return full or obj.author.username

    def get_avg_rating(self, obj):
        comments = obj.comments.all()
        if not comments:
            return 0.0
        return round(sum(c.rating for c in comments) / len(comments), 1)

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_related_recipes(self, obj):
        related = self.context.get('related_recipes', [])
        return RelatedRecipeSummarySerializer(related, many=True, context=self.context).data
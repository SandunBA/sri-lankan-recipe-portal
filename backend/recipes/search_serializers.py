from rest_framework import serializers

from .models import Recipe


class RecipeListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for recipe discovery, search, and Home Feed cards."""

    category_name = serializers.CharField(source='category.name', read_only=True)
    author_name = serializers.SerializerMethodField()
    avg_rating = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()

    class Meta:
        model = Recipe
        fields = (
            'id',
            'title',
            'description',
            'prep_time_minutes',
            'cook_time_minutes',
            'spice_level',
            'region',
            'image',
            'category',
            'category_name',
            'author_name',
            'avg_rating',
            'comment_count',
            'created_at',
        )

    def get_author_name(self, obj):
        full_name = f'{obj.author.first_name} {obj.author.last_name}'.strip()
        return full_name or obj.author.username

    def get_avg_rating(self, obj):
        avg = getattr(obj, 'avg_rating', None)
        if avg is None:
            return 0.0
        return round(float(avg), 1)

    def get_comment_count(self, obj):
        count = getattr(obj, 'comment_count', None)
        if count is not None:
            return int(count)
        return obj.comments.count()

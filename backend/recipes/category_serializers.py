from django.utils.text import slugify
from rest_framework import serializers

from .models import Category, Ingredient


class CategorySerializer(serializers.ModelSerializer):
    """Serializer for culinary categories with auto-generated slug and recipe count."""

    slug = serializers.SlugField(max_length=120, required=False, allow_blank=True)
    recipe_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ('id', 'name', 'slug', 'description', 'recipe_count')
        extra_kwargs = {
            'name': {'validators': []},
        }

    def get_recipe_count(self, obj):
        count = getattr(obj, 'recipe_count', None)
        if count is not None:
            return count
        return obj.recipes.distinct().count()

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Category name is required.')
        qs = Category.objects.filter(name__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A category with this name already exists.')
        return cleaned

    def validate(self, attrs):
        name = attrs.get('name') if 'name' in attrs else (self.instance.name if self.instance else '')
        slug = attrs.get('slug', '')
        if not slug and name:
            slug = slugify(name)
            attrs['slug'] = slug
        if not slug:
            raise serializers.ValidationError({'slug': 'A valid slug could not be generated from the name.'})
        qs = Category.objects.filter(slug__iexact=slug)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError({'slug': 'A category with this slug already exists.'})
        return attrs


class IngredientSerializer(serializers.ModelSerializer):
    """Serializer for reusable ingredients with case-insensitive uniqueness and recipe count."""

    recipe_count = serializers.SerializerMethodField()

    class Meta:
        model = Ingredient
        fields = ('id', 'name', 'default_unit', 'recipe_count')
        extra_kwargs = {
            'name': {'validators': []},
        }

    def get_recipe_count(self, obj):
        count = getattr(obj, 'recipe_count', None)
        if count is not None:
            return count
        return obj.recipes.distinct().count()

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Ingredient name is required.')
        qs = Ingredient.objects.filter(name__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('An ingredient with this name already exists.')
        return cleaned

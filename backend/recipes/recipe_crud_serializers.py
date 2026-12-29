import json

from django.db import transaction
from rest_framework import serializers

from .models import Ingredient, Recipe, RecipeIngredient


class RecipeIngredientInputSerializer(serializers.Serializer):
    """Validates one ingredient row for creating or updating a recipe."""

    ingredient = serializers.PrimaryKeyRelatedField(queryset=Ingredient.objects.all())
    quantity = serializers.CharField(max_length=50)
    unit = serializers.CharField(max_length=40, required=False, allow_blank=True, default='')


class RecipeCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating and updating recipes with M2M ingredients atomically."""

    ingredients = RecipeIngredientInputSerializer(many=True, write_only=True, required=False)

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
            'ingredients',
        )
        read_only_fields = ('id',)

    def to_internal_value(self, data):
        # Convert QueryDict (multipart/form-data) to a plain dict and parse JSON ingredients
        mutable = data.dict() if hasattr(data, 'dict') else dict(data)

        raw_ingredients = mutable.get('ingredients')
        if isinstance(raw_ingredients, str):
            try:
                mutable['ingredients'] = json.loads(raw_ingredients) if raw_ingredients.strip() else []
            except json.JSONDecodeError as exc:
                raise serializers.ValidationError({'ingredients': 'Invalid JSON format for ingredients.'}) from exc

        return super().to_internal_value(mutable)

    def validate_prep_time_minutes(self, value):
        if value <= 0:
            raise serializers.ValidationError('Prep time must be greater than 0 minutes.')
        return value

    def validate_cook_time_minutes(self, value):
        if value <= 0:
            raise serializers.ValidationError('Cook time must be greater than 0 minutes.')
        return value

    def validate_servings(self, value):
        if value <= 0:
            raise serializers.ValidationError('Servings must be at least 1.')
        return value

    def validate_ingredients(self, items):
        seen_ids = set()
        for item in items:
            ing_id = item['ingredient'].id
            if ing_id in seen_ids:
                raise serializers.ValidationError('Duplicate ingredients are not allowed in the same recipe.')
            seen_ids.add(ing_id)
        return items

    @transaction.atomic
    def create(self, validated_data):
        ingredients_data = validated_data.pop('ingredients', [])
        recipe = Recipe.objects.create(**validated_data)
        RecipeIngredient.objects.bulk_create([
            RecipeIngredient(
                recipe=recipe,
                ingredient=item['ingredient'],
                quantity=item['quantity'],
                unit=item.get('unit', ''),
            )
            for item in ingredients_data
        ])
        return recipe

    @transaction.atomic
    def update(self, instance, validated_data):
        ingredients_data = validated_data.pop('ingredients', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Only replace ingredients if the client sent the ingredients field
        if ingredients_data is not None:
            instance.recipe_ingredients.all().delete()
            RecipeIngredient.objects.bulk_create([
                RecipeIngredient(
                    recipe=instance,
                    ingredient=item['ingredient'],
                    quantity=item['quantity'],
                    unit=item.get('unit', ''),
                )
                for item in ingredients_data
            ])
        return instance
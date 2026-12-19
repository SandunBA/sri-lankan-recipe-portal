from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def category_list_create(request):
    return Response({'detail': 'CST23036: Categories endpoint ready'})


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def ingredient_list_create(request):
    return Response({'detail': 'CST23036: Ingredients endpoint ready'})
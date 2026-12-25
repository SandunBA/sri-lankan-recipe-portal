from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_recipe(request):
    return Response({'detail': 'CST23017: Create recipe endpoint ready'})


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_recipe(request, pk):
    return Response({'detail': f'CST23017: Update recipe {pk} endpoint ready'})
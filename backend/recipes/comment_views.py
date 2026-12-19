from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def recipe_detail(request, pk):
    return Response({'detail': f'CST23022: Recipe {pk} detail endpoint ready'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_comment(request, pk):
    return Response({'detail': f'CST23022: Create comment for recipe {pk} endpoint ready'})


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_comment(request, pk):
    return Response({'detail': f'CST23022: Delete comment {pk} endpoint ready'})
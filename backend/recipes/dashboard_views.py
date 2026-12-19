from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_recipes(request):
    return Response({'detail': 'CST23081: My recipes dashboard endpoint ready', 'results': []})


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_recipe(request, pk):
    return Response({'detail': f'CST23081: Delete recipe {pk} endpoint ready'})
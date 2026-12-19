from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def list_recipes(request):
    return Response({'detail': 'CST23074: Recipe search & list endpoint ready', 'results': []})
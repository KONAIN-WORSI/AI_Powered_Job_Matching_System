from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny
from .serializers import RegisterSerializer, CustomLoginSerializer, LogOutSerializer, JobSeekerProfileSerializer, DashboardSummarySerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.response import Response
from rest_framework import status
from rest_framework import generics
from .permissions import IsJobSeeker

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny] # Anyone (even unauthenticated) can register


class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomLoginSerializer
    permission_classes = [AllowAny]


class LogOutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogOutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)


        try:
            old_refresh_token = serializer.validated_data['refresh']
            token = RefreshToken(old_refresh_token)
            token.blacklist()

            return Response({"message":"Log Out Successfully!"}, status=status.HTTP_205_RESET_CONTENT)
        except TokenError:
            return Response({"error": "token is invalid or already blacklisted"}, status=status.HTTP_400_BAD_REQUEST)


class JobSeekerProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]
    serializer_class = JobSeekerProfileSerializer

    def get_object(self):
        return self.request.user.jobseekerprofile


class JobSeekerDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def get(self, request):
        serializer = DashboardSummarySerializer(request.user)

        return Response(
            {"message": "Dashboard data retrieved successfully!",
             "payload": serializer.data
             },
             status=status.HTTP_200_OK
        )


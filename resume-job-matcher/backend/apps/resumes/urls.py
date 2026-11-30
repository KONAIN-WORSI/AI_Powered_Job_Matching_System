from django.urls import path
from .views import (
    ResumeDeleteView,
    ResumeDetailView,
    ResumeListView,
    ResumePreviewView,
    ResumeUploadProgressView,
    ResumeUploadView,
)

app_name = 'resumes'
urlpatterns = [
    path('resumes/', ResumeListView.as_view(), name='resume-list'),
    path('resumes/upload/progress/', ResumeUploadProgressView.as_view(), name='resume-upload-progress'),
    path('resumes/upload/', ResumeUploadView.as_view(), name='resume-upload'),
    path('resumes/<int:pk>/preview/', ResumePreviewView.as_view(), name='resume-preview'),
    path('resumes/<int:pk>/', ResumeDetailView.as_view(), name='resume-detail'),
    path('resumes/<int:pk>/delete/', ResumeDeleteView.as_view(), name='resume-delete'),

]

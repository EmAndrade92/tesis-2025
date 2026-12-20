from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_nested import routers

from .views import (
    SurveyViewSet,
    QuestionViewSet,
    AnswerViewSet,
    SurveyAssignmentViewSet,
    SurveyRecipientViewSet,
)

# 🔹 Router principal
router = DefaultRouter()
router.register(r'surveys', SurveyViewSet, basename='survey')
router.register(r'questions', QuestionViewSet, basename='question')
router.register(r'answers', AnswerViewSet, basename='answer')
router.register(r'assignments', SurveyAssignmentViewSet, basename='survey-assignment')
router.register(r'recipients', SurveyRecipientViewSet, basename='survey-recipient')

# 🔹 Nested: /surveys/{id}/questions/
survey_router = routers.NestedDefaultRouter(router, r'surveys', lookup='survey')
survey_router.register(r'questions', QuestionViewSet, basename='survey-questions')

# 🔹 Nested: /surveys/{survey_id}/questions/{question_id}/answers/
question_router = routers.NestedDefaultRouter(survey_router, r'questions', lookup='question')
question_router.register(r'answers', AnswerViewSet, basename='question-answers')

# 🔹 URLs finales
urlpatterns = [
    path("", include(router.urls)),
    path("", include(survey_router.urls)),
    path("", include(question_router.urls)),
]
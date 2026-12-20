from django.contrib import admin
from .models import Survey, Question, Answer
from .models import SurveyRecipient


# Register your models here.
admin.site.register(Survey)
admin.site.register(Question)
admin.site.register(Answer)
admin.site.register(SurveyRecipient)
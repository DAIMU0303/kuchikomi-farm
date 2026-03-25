from flask import Blueprint

survey_results_bp = Blueprint('survey_results', __name__, url_prefix='/api/survey-results')

from . import views 
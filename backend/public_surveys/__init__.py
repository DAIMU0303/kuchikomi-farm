from flask import Blueprint

public_surveys_bp = Blueprint('public_surveys', __name__, url_prefix='/public')

from . import views 
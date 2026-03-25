from flask import Blueprint

widgets_bp = Blueprint('widgets', __name__, url_prefix='/api/widgets')

from . import views 
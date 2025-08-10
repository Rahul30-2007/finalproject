"""
EduShield-AI Backend Package Initializer

This file serves three main purposes:
1. Creates the Flask application instance
2. Configures the application
3. Initializes extensions and blueprints

Structure follows Flask application factory pattern for better:
- Testability
- Configuration management
- Scalability
"""

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_cors import CORS
from flask_jwt_extended import JWTManager


# Initialize extensions
db = SQLAlchemy()
migrate = Migrate()
cors = CORS()
jwt = JWTManager()

def create_app(config_class='config.Config'):
    """Application factory"""
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions with app
    db.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(app)
    jwt.init_app(app)

    # Register blueprints
    from .routes.auth import auth_bp
    from .routes.students import students_bp
    app.register_blueprint(auth_bp)
    app.register_blueprint(students_bp)

    return app

def initialize_extensions(app):
    """Helper function to initialize Flask extensions"""
    # Database ORM
    db.init_app(app)
    
    # Database migrations
    migrate.init_app(app, db)
    
    # Cross-Origin Resource Sharing
    cors.init_app(app, resources={
        r"/api/*": {
            "origins": app.config['ALLOWED_ORIGINS'],
            "methods": ["GET", "POST", "PUT", "DELETE"],
            "allow_headers": ["Authorization", "Content-Type"]
        }
    })
    
    # JWT Authentication
    jwt.init_app(app)
    
    # Additional extension initializations can go here

def register_blueprints(app):
    """Register all API blueprints"""
    from app.routes.auth import auth_bp
    from app.routes.students import students_bp
    from app.routes.teachers import teachers_bp
    from app.routes.hods import hods_bp
    from app.routes.counselors import counselors_bp
    
    # API version prefix
    api_prefix = '/api/v1'
    
    app.register_blueprint(auth_bp, url_prefix=f'{api_prefix}/auth')
    app.register_blueprint(students_bp, url_prefix=f'{api_prefix}/students')
    app.register_blueprint(teachers_bp, url_prefix=f'{api_prefix}/teachers')
    app.register_blueprint(hods_bp, url_prefix=f'{api_prefix}/hods')
    app.register_blueprint(counselors_bp, url_prefix=f'{api_prefix}/counselors')

def register_error_handlers(app):
    """Register global error handlers"""
    from flask import jsonify
    from werkzeug.exceptions import HTTPException
    
    @app.errorhandler(HTTPException)
    def handle_http_error(exc):
        response = {
            'error': exc.description,
            'status_code': exc.code
        }
        return jsonify(response), exc.code
    
    @app.errorhandler(404)
    def handle_404(error):
        return jsonify({'error': 'Not found'}), 404
    
    @app.errorhandler(500)
    def handle_500(error):
        return jsonify({'error': 'Internal server error'}), 500

# Create app instance using factory (default to development config)
app = create_app()
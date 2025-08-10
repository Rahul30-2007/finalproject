# main setup file
"""
EduShield-AI Main Application Entry Point

Responsibilities:
1. Creates and configures the Flask application
2. Initializes all extensions
3. Registers blueprints (routes)
4. Handles startup tasks
"""

import os
from flask import Flask, jsonify
from app.database import init_db
from app.config import config  # Import config settings
from app.routes import register_blueprints
from app.ai.risk_prediction import init_ai_models

def create_app(config_name='development'):
    """Application Factory Pattern
    
    Args:
        config_name (str): Configuration environment ('development', 'production', 'testing')
        
    Returns:
        Flask: Configured Flask application instance
    """
    # Initialize Flask app
    app = Flask(__name__)
    
    # Load configuration
    app.config.from_object(config[config_name])
    
    # Initialize extensions
    initialize_extensions(app)
    
    # Register blueprints (routes)
    register_blueprints(app)
    
    # Initialize AI models
    init_ai_models(app)
    
    # Register error handlers
    register_error_handlers(app)
    
    # CLI commands
    register_commands(app)
    
    return app

def initialize_extensions(app):
    """Initialize all Flask extensions"""
    from app.extentions import db,  migrate, cors, jwt
    
    # Database
    db.init_app(app)
    migrate.init_app(app, db)
    
    # CORS
    cors.init_app(app, resources={
        r"/api/*": {
            "origins": app.config['ALLOWED_ORIGINS'],
            "methods": ["GET", "POST", "PUT", "DELETE"],
            "allow_headers": ["Authorization", "Content-Type"]
        }
    })
    
    # JWT
    jwt.init_app(app)
    
    # Additional extensions can be added here

def register_error_handlers(app):
    """Global error handlers"""
    
    @app.errorhandler(400)
    def handle_bad_request(e):
        return jsonify({
            "error": "Bad request",
            "message": str(e)
        }), 400
    
    @app.errorhandler(404)
    def handle_not_found(e):
        return jsonify({
            "error": "Not found",
            "message": "The requested resource was not found"
        }), 404
    
    @app.errorhandler(500)
    def handle_server_error(e):
        return jsonify({
            "error": "Internal server error",
            "message": "An unexpected error occurred"
        }), 500

def register_commands(app):
    """Register CLI commands"""
    @app.cli.command('init-db')
    def initialize_database():
        """Initialize the database"""
        init_db()
        print("Database initialized successfully")
    
    @app.cli.command('load-fixtures')
    def load_fixtures():
        """Load sample data"""
        from app.utils.fixtures import load_sample_data
        load_sample_data()
        print("Sample data loaded successfully")

if __name__ == '__main__':
    # Run the application
    app = create_app()
    
    # When running in development mode
    if app.config['ENV'] == 'development':
        app.run(host='0.0.0.0', port=5000, debug=True)
    else:
        app.run()
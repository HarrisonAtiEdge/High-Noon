# Vitamin Society Game Application

## Overview
A real-time multiplayer quiz game application built with Express.js, Socket.IO, and Firebase. The application consists of a moderator interface to control the game and a player interface for participants.

## Project Structure
- `/public` - Player interface (buzzer system, login)
- `/moderator` - Moderator interface (game control, rounds, results)
- `server.js` - Express server with Socket.IO for real-time communication
- Firebase Realtime Database for data storage

## Technology Stack
- Node.js with Express
- Socket.IO for real-time bidirectional communication
- Firebase Realtime Database
- Static HTML/CSS/JavaScript frontend

## Key Features
- Real-time game synchronization between moderator and players
- Multiple game rounds with different question types
- Buzzer system for player responses
- Score tracking and leaderboards
- Timer functionality for timed questions

## Configuration
- Server runs on port 5000
- Firebase credentials are configured in firebase-config.js files
- Socket.IO handles communication between moderator and players

## Recent Changes (Oct 6, 2025)
- Updated server to bind to port 5000 on 0.0.0.0 for Replit compatibility
- Added Firebase app initialization safety check to prevent re-initialization errors
- Configured for Replit deployment environment

## Architecture Notes
- Express serves static files from both /public and /moderator directories
- Socket.IO events: login, changeScreen, changeScreen2-5 for game state management
- Firebase stores team data under 'Augmentin' reference

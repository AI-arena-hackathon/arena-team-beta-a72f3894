#!/bin/bash
set -e

echo "🚀 Setting up Adaptive Edge Dashboard..."

# Create data directory
mkdir -p data

# Install dependencies
echo "📦 Installing dependencies..."
npm ci

# Initialize database
echo "🗄️  Initializing database..."
npm run db:init

# Build frontend
echo "🔨 Building frontend..."
npm run build

echo "✅ Setup complete!"
echo ""
echo "To start the development servers:"
echo "  npm run dev"
echo ""
echo "To start the production server:"
echo "  npm start"
echo ""
echo "The dashboard will be available at http://localhost:3000"
#!/bin/bash

# Package script for Odoo Chatter Integration Thunderbird Extension

echo "📦 Packaging Odoo Chatter Integration Extension..."

# Create a temporary directory for packaging
TEMP_DIR="thunderbird-odoo-chatter-package"
PACKAGE_NAME="odoo-chatter-integration.xpi"

# Remove existing package if it exists
if [ -f "$PACKAGE_NAME" ]; then
    echo "🗑️  Removing existing package..."
    rm "$PACKAGE_NAME"
fi

# Remove existing temp directory if it exists
if [ -d "$TEMP_DIR" ]; then
    echo "🗑️  Cleaning up previous build..."
    rm -rf "$TEMP_DIR"
fi

# Create temp directory and copy files
echo "📁 Creating package structure..."
mkdir -p "$TEMP_DIR"

# Copy essential files
cp manifest.json "$TEMP_DIR/"
cp background.js "$TEMP_DIR/"
cp README.md "$TEMP_DIR/"

# Copy directories
cp -r js/ "$TEMP_DIR/"
cp -r options/ "$TEMP_DIR/"

# Create the XPI package (which is just a ZIP file with .xpi extension)
echo "🔧 Creating XPI package..."
cd "$TEMP_DIR"
zip -r "../$PACKAGE_NAME" ./*
cd ..

# Clean up temp directory
echo "🧹 Cleaning up..."
rm -rf "$TEMP_DIR"

echo "✅ Package created: $PACKAGE_NAME"
echo ""
echo "📋 Installation Instructions:"
echo "1. Open Thunderbird"
echo "2. Go to Tools > Add-ons and Themes"
echo "3. Click the gear icon and select 'Install Add-on From File'"
echo "4. Select the $PACKAGE_NAME file"
echo "5. Follow the installation prompts"
echo ""
echo "🔧 For development installation:"
echo "1. Go to Tools > Add-ons and Themes"
echo "2. Click the gear icon and select 'Debug Add-ons'"
echo "3. Click 'Load Temporary Add-on'"
echo "4. Select the manifest.json file from this directory"
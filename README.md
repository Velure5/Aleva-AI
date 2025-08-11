# Aleva - Personal Fitness & Nutrition Coach

Aleva is a women-focused fitness and nutrition assistant that generates personalized workout plans and meal plans based on your goals, fitness level, and preferences.

## Features

- **Personalized Workout Plans**: Tailored to your fitness level, goals, and available equipment
- **7-Day Meal Plans**: Customized based on your dietary preferences, allergies, and calorie targets
- **Smart Recommendations**: AI-powered suggestions for exercises and nutrition
- **Beautiful UI**: Modern, responsive design with gradient aesthetics

## How to Run

Since this is a React app that needs to run in a browser environment, you'll need to use a local HTTP server:

### Option 1: Python HTTP Server (Recommended)
```bash
# Navigate to the project directory
cd /path/to/Aleva

# Start a local HTTP server
python3 -m http.server 8000

# Open your browser and visit:
# http://localhost:8000
```

### Option 2: Node.js HTTP Server
```bash
# If you have Node.js installed
npx http-server -p 8000

# Open your browser and visit:
# http://localhost:8000
```

## Important Notes

- **Don't open the HTML file directly** in your browser (using `file://` protocol) - this won't work due to CORS restrictions
- The app uses Firebase for data storage, but includes mock implementations for demo purposes
- All dependencies are loaded from CDN, so you need an internet connection
- The app is designed to work in modern browsers

## File Structure

- `index.html` - Main HTML file that loads the app
- `app.js` - React application code
- `README.md` - This file

## Troubleshooting

If you see a blank page:
1. Check the browser console for errors
2. Make sure you're using `http://localhost:8000` and not `file://`
3. Verify that all scripts are loading properly in the Network tab

## Local Storage Mode

The app runs completely offline using local storage:
- No Firebase account required
- All data is stored locally in your browser
- Works offline without internet connection
- No external dependencies beyond React and Tailwind CSS

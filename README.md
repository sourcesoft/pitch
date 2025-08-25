# Ear Training & Pitch Practice App

A modern web application for practicing ear training and vocal pitch matching using React, Vite, and Web Audio API.

## Features

- **Real-time Pitch Detection**: Uses microphone input to detect your sung pitch
- **Visual Feedback**: Shows how close your pitch is to the target note
- **Customizable Note Range**: Select any range of notes from C0 to C8
- **Keyboard Controls**: Intuitive space bar controls for note playback and navigation
- **Note Hints**: Toggle note information display during practice
- **Responsive Design**: Works on desktop and mobile devices

## How to Use

### Getting Started
1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Development Server**:
   ```bash
   npm run dev
   ```

3. **Open Browser**: Navigate to `http://localhost:5173`

### Gameplay Instructions

1. **Main Menu**:
   - Select your desired note range (e.g., C3 to B3)
   - Press **Space** or click "Start Training" to begin

2. **During Practice**:
   - **Space**: Play the current note
   - **Double Space** (within 1 second): Change to a random note from your selected range
   - **M**: Toggle note hint display
   - **Escape**: Return to main menu

3. **Pitch Matching**:
   - Sing into your microphone to match the target note
   - Watch the visual indicator to see how close you are
   - Green = Excellent, Yellow = Getting closer, Red = Keep trying

## Technical Details

### Audio Processing
- **Pitch Detection**: Uses autocorrelation algorithm for real-time frequency analysis
- **Tone Generation**: Pure sine wave tones using Web Audio API
- **Microphone Access**: Requests user permission for audio input

### Note System
- **Frequency Range**: C0 (16.35 Hz) to C8 (4186.01 Hz)
- **Accuracy Calculation**: Based on cents deviation from target frequency
- **Visual Feedback**: Real-time pitch indicator with color-coded accuracy levels

### Browser Compatibility
- **Required**: Modern browsers with Web Audio API support
- **Recommended**: Chrome, Firefox, Safari, Edge (latest versions)
- **Mobile**: iOS Safari 14+, Android Chrome 80+

## Project Structure

```
src/
├── components/
│   ├── MainMenu.jsx          # Main menu with range selection
│   ├── GameScreen.jsx        # Main gameplay interface
│   └── PitchDisplay.jsx      # Visual pitch feedback component
├── hooks/
│   └── useAudio.js           # Custom hook for audio processing
├── utils/
│   └── audioUtils.js         # Audio utilities and calculations
├── App.jsx                   # Main application component
├── main.jsx                  # Application entry point
└── index.css                 # Global styles
```

## Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Key Technologies
- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Web Audio API** - Audio processing and synthesis
- **CSS3** - Modern styling with gradients and animations

## Browser Permissions

The application requires microphone access for pitch detection. When prompted:
1. Click "Allow" to grant microphone permission
2. If denied, refresh the page and try again
3. Ensure your microphone is working and not muted

## Troubleshooting

### Common Issues

1. **No Audio Output**:
   - Check browser audio settings
   - Ensure system volume is not muted
   - Try refreshing the page

2. **Microphone Not Working**:
   - Check microphone permissions in browser settings
   - Ensure microphone is not being used by other applications
   - Try a different browser

3. **Pitch Detection Issues**:
   - Speak/sing clearly into the microphone
   - Reduce background noise
   - Ensure microphone is close to your mouth

### Performance Tips
- Close other audio applications
- Use headphones for better audio isolation
- Practice in a quiet environment

## License

This project is open source and available under the MIT License.

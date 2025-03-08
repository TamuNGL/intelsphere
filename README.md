# Intelsphere - Satellite Image Preprocessor UI

## Overview
Intelsphere is a modern, interactive web application designed to facilitate the preprocessing and visualization of satellite imagery for computer vision and machine learning applications. Built with Next.js and React, it provides a responsive and intuitive user interface to interact with the Satellite Image Preprocessor backend API.

## Features

### Image Management
- Upload, browse, and manage satellite images
- View image details and metadata
- Organize and sort images by various criteria
- Preview thumbnails and full-resolution images

### Geospatial Data Integration
- Upload and manage GeoJSON files containing bounding box data
- Visualize object locations with interactive bounding boxes
- Map visualization of geographical data
- Class distribution analysis and statistics

### Image Preprocessing Pipeline
- Configure and run customizable preprocessing pipelines
- Support for multiple image transformations:
  - Cropping and resizing
  - Horizontal and vertical flipping
  - Color adjustments (brightness, contrast, saturation, hue)
  - Rotation and affine transformations
  - Random resized cropping
  - Gaussian blur and other effects
- Real-time progress tracking and status updates
- View before/after comparisons of preprocessed images

### AI-Powered Image Augmentation
- Integration with Stable Diffusion for advanced image augmentation
- Control various augmentation parameters and styles
- Generate synthetic satellite imagery with diffusion models

### Interactive Visualization
- Dark/light mode toggle for UI customization
- Class distribution charts and analytics
- Interactive map view with bounding box overlays
- Side-by-side comparison of original and processed images

## Technology Stack
- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui
- **Visualization**: Leaflet, Maplibre, Plotly
- **API Integration**: Axios
- **State Management**: React Hooks and Context API

## Project Structure
```
/intelsphere/
├── src/                   # Source code
│   ├── app/               # Next.js app router
│   │   ├── globals.css    # Global styles
│   │   └── page.tsx       # Main application page
│   ├── components/        # React components
│   │   ├── ui/            # UI components
│   │   ├── context/       # Context providers
│   │   └── ...            # Feature-specific components
│   ├── hooks/             # Custom React hooks
│   └── constants.tsx      # Global constants and config
├── public/                # Static assets
├── tsconfig.json          # TypeScript configuration
├── tailwind.config.ts     # Tailwind CSS configuration
├── components.json        # Component configuration
├── next.config.mjs        # Next.js configuration
└── package.json          # Project dependencies
```

## Installation

### Prerequisites
- Node.js 18.x or later
- Yarn or npm
- Backend API server running (Satellite Image Preprocessor)

### Setup
1. Clone the repository
   ```bash
   git clone https://github.com/yourusername/intelsphere.git
   cd intelsphere
   ```

2. Install dependencies
   ```bash
   npm install
   # or
   yarn install
   ```

3. Configure environment variables
   - Create a `.env.local` file in the project root
   - Set the API base URL:
   ```
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
   ```

4. Start the development server
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. Open your browser and navigate to `http://localhost:3000`

## Usage

### Connecting to the Backend API
By default, Intelsphere connects to a backend API running at `http://localhost:8000`. You can change this in the settings drawer of the UI or by updating the API_BASE_URL in the constants file.

### Navigation
- **Database**: Browse and manage uploaded images and GeoJSON files
- **Augmentation**: Configure and run preprocessing pipelines
- **Visualization**: View class distributions and image visualizations
- **Map**: Explore geographical data on an interactive map
- **Diffusion**: Apply AI-based image augmentation

### Preprocessing Workflow
1. Upload satellite images and GeoJSON files in the Database tab
2. Navigate to the Augmentation tab to configure preprocessing options
3. Select a GeoJSON file containing object annotations
4. Configure transformation parameters (cropping, resizing, augmentations)
5. Run the preprocessing pipeline
6. Monitor progress in real-time
7. View and download processed results

## Backend Integration
Intelsphere is designed to work with the Satellite Image Preprocessor backend. Make sure the backend API server is running and accessible. For information on setting up the backend, refer to the Satellite Image Preprocessor documentation.

## Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

## License
This project is licensed under the MIT License.
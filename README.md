# Intelsphere - Satellite Image Preprocessor UI

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.2-black" alt="Next.js 15.2">
  <img src="https://img.shields.io/badge/React-18.3-blue" alt="React 18.3">
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue" alt="TypeScript 5.7">
  <img src="https://img.shields.io/badge/Tailwind-3.4-blue" alt="Tailwind 3.4">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License">
</p>

## Overview

Intelsphere is a sophisticated, interactive web application designed to streamline the preprocessing and visualization of satellite imagery for computer vision and machine learning applications. Built with Next.js and React, it provides a responsive and intuitive user interface to interact with the Satellite Image Preprocessor backend API.

This application serves as an essential tool for remote sensing professionals, GIS specialists, and AI researchers working with earth observation data. Intelsphere simplifies complex preprocessing workflows, enhances dataset quality through intelligent augmentation, and provides comprehensive visualization tools to ensure optimal training data for machine learning models.

## Features

### Image Database Management
- Upload, browse, and manage high-resolution satellite images in various formats
- View detailed image metadata including geospatial coordinates, acquisition date, and sensor information
- Organize images with filtering, sorting, and search functionality
- Preview thumbnails and full-resolution images with zoom capabilities
- Batch operations for efficient image management

### Geospatial Data Integration
- Upload, parse, and validate GeoJSON files containing bounding box annotations and metadata
- Interactive visualization of object locations with customizable bounding boxes
- Geographic map visualization with multiple base layer options
- Class distribution analysis with statistical insights and visualizations
- Spatial query and filtering capabilities

### Advanced Image Preprocessing Pipeline
- Configurable preprocessing workflows with real-time preview
- Comprehensive image transformation options:
  - Precise cropping with pixel-level control and aspect ratio preservation
  - Intelligent resizing with multiple interpolation methods
  - Multi-directional flipping (horizontal/vertical) and rotation
  - Advanced color adjustments (brightness, contrast, saturation, hue, gamma)
  - Affine and perspective transformations with control points
  - Random resized cropping with customizable parameters
  - Gaussian blur, noise addition, and other enhancement effects
  - Channel manipulation for multispectral imagery
- Real-time progress tracking with detailed status updates
- Interactive before/after comparisons of preprocessing effects
- Batch processing with customizable execution parameters

### AI-Powered Image Augmentation
- Integration with various AI models (Stable Diffusion and FLUX) for advanced image augmentation
- Controllable generation parameters for creating synthetic satellite imagery
- Style transfer between different imaging modalities
- Atmospheric condition simulation (clouds, haze, shadows)
- Object insertion and removal capabilities
- Semantic integrity preservation during augmentation

### Comprehensive Visualization Tools
- Responsive dark/light mode UI with accessibility features
- Interactive class distribution charts with customizable visualization options:
  - Pie charts, bar graphs, and histograms for class balance analysis
  - Geographical distribution maps of object classes
  - Temporal analysis of dataset composition
- Side-by-side comparison of original and processed images
- Annotation overlay visualization with class-specific highlighting
- Heatmap generation for object density analysis

### API Integration and Workflow Automation
- Seamless connection to Satellite Image Preprocessor backend API
- Configurable API endpoints with authentication support
- Automated workflow scheduling for batch processing
- Export capabilities for processed datasets in various formats
- Dataset versioning and change tracking

## Technical Architecture

### Frontend Technology Stack
- **Framework**: Next.js 15.1 with React 18.3, TypeScript 5.7
- **Styling**: Tailwind CSS 3.4 with shadcn/ui component library
- **State Management**: React Context API with custom hooks
- **Data Fetching**: Axios for API integration
- **Visualization**: 
  - Leaflet & Maplibre for interactive maps
  - Plotly, D3, and Recharts for data visualization
  - Framer Motion for animations and transitions
- **UI Components**: Radix UI primitives with custom styling
- **Performance Optimization**: 
  - React lazy loading for components and images
  - Debounced inputs for performance
  - Virtualized lists for handling large datasets

### Key Components
- **ImageBrowser**: Manages the browsing, filtering, and selection of satellite images
- **GeojsonBrowser**: Handles GeoJSON file management and visualization
- **TransformationOptions**: Configures image preprocessing parameters
- **ModelBasedAugmentation**: Controls AI-based model augmentation (Stable Diffusion and FLUX)
- **Map**: Provides interactive geospatial visualization
- **ClassDistribution**: Visualizes dataset class balance and statistics
- **ImageVisualization**: Enables detailed image inspection and comparison

### Custom Hooks
- **useImages**: Manages image data fetching and manipulation
- **useGeojson**: Handles GeoJSON data operations
- **usePreprocessedImages**: Controls processed image retrieval and management
- **useSettings**: Manages application-wide settings
- **useDebounce**: Optimizes performance for input handling

### Context Providers
- **SettingsContext**: Manages global application settings and API configuration

## Project Structure
```
/intelsphere/
├── src/                   # Source code
│   ├── app/               # Next.js app router
│   │   ├── globals.css    # Global styles
│   │   └── page.tsx       # Main application page
│   ├── components/        # React components
│   │   ├── ui/            # UI components from shadcn/ui
│   │   ├── context/       # Context providers
│   │   ├── ImageBrowser.tsx       # Image management
│   │   ├── GeojsonBrowser.tsx     # GeoJSON management
│   │   ├── Map.tsx                # Map visualization
│   │   ├── TransformationOptions.tsx # Preprocessing options
│   │   ├── ModelBasedAugmentation.tsx          # AI augmentation
│   │   └── ...            # Other feature-specific components
│   ├── hooks/             # Custom React hooks
│   │   ├── useImages.tsx          # Image data management
│   │   ├── useGeojson.tsx         # GeoJSON data management
│   │   ├── usePreprocessedImages.tsx # Processed images
│   │   └── ...            # Other utility hooks
│   ├── contexts/          # React context providers
│   ├── utils/             # Utility functions
│   ├── lib/               # Library code and third-party integrations
│   └── constants.tsx      # Global constants and configuration
├── public/                # Static assets
├── tsconfig.json          # TypeScript configuration
├── tailwind.config.ts     # Tailwind CSS configuration
├── components.json        # Component configuration
├── next.config.mjs        # Next.js configuration
└── package.json           # Project dependencies
```

## Installation

### Prerequisites
- Node.js 18.x or later
- npm or yarn package manager
- Satellite Image Preprocessor backend API running

### Development Setup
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
   - Configure the following variables:
   ```
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
   NEXT_PUBLIC_MAP_TILE_URL=https://your-map-tile-provider.com/{z}/{x}/{y}.png
   NEXT_PUBLIC_MAP_ATTRIBUTION=© Map data contributors
   ```

4. Start the development server
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. Open your browser and navigate to `http://localhost:3000`

### Production Deployment

1. Build the application
   ```bash
   npm run build
   # or
   yarn build
   ```

2. Start the production server
   ```bash
   npm run start
   # or
   yarn start
   ```

3. For containerized deployment, a Dockerfile is available in the repository

### Docker Deployment

1. Using Docker
   ```bash
   # Build the Docker image
   docker build -t intelsphere .
   
   # Run the container
   docker run --name intelsphere -p 3000:3000 intelsphere
   ```

2. Using Docker Compose
   ```bash
   # Build and run with Docker Compose
   docker-compose up -d
   ```

3. Access the application at `http://localhost:3000`

## Usage Guide

### First-Time Setup
1. Open the Settings drawer from the sidebar
2. Configure the API base URL to connect to your backend instance
3. Set preferred UI theme (light/dark) and map visualization options

### Image Management Workflow
1. Navigate to the Database tab in the sidebar
2. Use the Upload button to add satellite images to the database
3. Browse uploaded images with filtering and sorting options
4. Select images to view metadata and prepare for preprocessing

### Annotation Management
1. In the Database tab, switch to the GeoJSON section
2. Upload GeoJSON files containing object annotations
3. View annotation statistics and class distribution
4. Verify annotations by overlaying them on corresponding images

### Preprocessing Workflow
1. Navigate to the Augmentation tab in the sidebar
2. Select source images for preprocessing
3. Choose a GeoJSON file containing annotations if needed
4. Configure transformation parameters:
   - Set cropping dimensions and strategy
   - Configure resizing options
   - Select augmentation techniques to apply
   - Adjust color transformation parameters
5. Click "Start Processing" to initiate the preprocessing pipeline
6. Monitor progress in real-time with the progress indicator
7. View and validate processed results
8. Download processed images individually or as a batch

### Visualization Tools
1. Navigate to the Visualization tab
2. Explore class distribution charts and statistics
3. Use comparison tools to view before/after results
4. Adjust visualization parameters for custom views

### Map Exploration
1. Navigate to the Map tab
2. View geographical distribution of data
3. Toggle different layers and visualization options
4. Interact with objects on the map for detailed information

### AI Augmentation
1. Navigate to the Model-based Augmentation tab
2. Select source images for augmentation
3. (Optional) Select a GeoJSON file to preserve geographic metadata
4. Configure model parameters (Stable Diffusion or FLUX)
5. Generate synthetic variations of satellite imagery
6. Save successful generations to the database

## Backend Integration
Intelsphere is designed to integrate with the Satellite Image Preprocessor backend API. The communication happens through RESTful endpoints for various operations:

- `/api/images`: Image upload and management
- `/api/geojson`: GeoJSON file operations
- `/api/preprocess`: Preprocessing pipeline execution
- `/api/diffusion`: Model-based image augmentation
- `/api/statistics`: Dataset analytics and statistics

For information on setting up the backend, refer to the Satellite Image Preprocessor documentation.

## Performance Considerations
- Use image optimization settings for large satellite images
- Consider batch size limitations when processing multiple images
- Configure appropriate timeout values for long-running operations
- Enable caching for frequently accessed resources

## Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License
This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments
- shadcn/ui for the component library
- Tailwind CSS team for the styling framework
- Maplibre and Leaflet for mapping capabilities
- The Next.js team for the React framework

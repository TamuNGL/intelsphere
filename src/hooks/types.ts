export interface TransformationConfig {
    enabled: boolean;
    probability: number;
    parameters?: Record<string, any>;
  }
  
  export interface Configuration {
    image_dir: string;
    crop_image_dir: string;
    save_dir: string;
    batch_size: number;
    enable_cropping: boolean;
    crop_size: number;
    enable_resize: boolean;
    resize_image_size: number;
    use_normalization: boolean;
    save_transformed: boolean;
    num_transformed_images: number;
    random_horizontal_flip: TransformationConfig;
    random_vertical_flip: TransformationConfig;
    color_jitter: TransformationConfig;
    random_rotation: TransformationConfig;
    random_resized_crop: TransformationConfig;
    random_affine: TransformationConfig;
    random_grayscale: TransformationConfig;
    gaussian_blur: TransformationConfig;
    geojson_filename: string;
    
  }
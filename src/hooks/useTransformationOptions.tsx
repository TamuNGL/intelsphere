import useLocalStorage from "@/hooks/useLocalStorage";


export default function useTransformationOptions() {
    const [enableCropping, setEnableCropping] = useLocalStorage<boolean>("enableCropping", false);
    const [cropSize, setCropSize] = useLocalStorage<number>("cropSize", 512);
  
    // Resizing settings
    const [enableResize, setEnableResize] = useLocalStorage<boolean>("enableResize", false);
    const [resizeImageSize, setResizeImageSize] = useLocalStorage<number>("resizeImageSize", 256);
  
    const [brightnessValue, setBrightnessValue] = useLocalStorage<number>("brightnessValue", 0.5);
    const [contrastValue, setContrastValue] = useLocalStorage<number>("contrastValue", 0.5);
    const [saturationValue, setSaturationValue] = useLocalStorage<number>("saturationValue", 0.5);
    const [hueValue, setHueValue] = useLocalStorage<number>("hueValue", 0.1);
    const [rotationMinValue, setRotationMinValue] = useLocalStorage<number>("rotationMinValue", -45);
    const [rotationMaxValue, setRotationMaxValue] = useLocalStorage<number>("rotationMaxValue", 45);
  
    const [scaleMinValue, setScaleMinValue] = useLocalStorage<number>("scaleMinValue", 0.08);
    const [scaleMaxValue, setScaleMaxValue] = useLocalStorage<number>("scaleMaxValue", 1);
    const [affineDegrees, setAffineDegrees] = useLocalStorage<number>("affineDegrees", 30);
    const [affineTranslateX, setAffineTranslateX] = useLocalStorage<number>("affineTranslateX", 0.1);
    const [affineTranslateY, setAffineTranslateY] = useLocalStorage<number>("affineTranslateY", 0.1);
    const [affineScaleX, setAffineScaleX] = useLocalStorage<number>("affineScaleX", 1.0);
    const [affineScaleY, setAffineScaleY] = useLocalStorage<number>("affineScaleY", 1.0);
    const [blurSigma, setBlurSigma] = useLocalStorage<number>("blurSigma", 0.5);
    const [gaussianBlurKernel, setGaussianBlurKernel] = useLocalStorage<number>("gaussianBlurKernel", 5);
  
    // Transformation probabilities
    const [horizontalFlipProbability, setHorizontalFlipProbability] = useLocalStorage<number>("horizontalFlipProbability", 0.5);
    const [verticalFlipProbability, setVerticalFlipProbability] = useLocalStorage<number>("verticalFlipProbability", 0.5);
    const [colorJitterProbability, setColorJitterProbability] = useLocalStorage<number>("colorJitterProbability", 0.5);
    const [rotationProbability, setRotationProbability] = useLocalStorage<number>("rotationProbability", 0.5);
    const [randomResizedCropProbability, setRandomResizedCropProbability] = useLocalStorage<number>("randomResizedCropProbability", 0.5);
    const [randomAffineProbability, setRandomAffineProbability] = useLocalStorage<number>("randomAffineProbability", 0.5);
    const [randomGrayscaleProbability, setRandomGrayscaleProbability] = useLocalStorage<number>("randomGrayscaleProbability", 0.5);
    const [gaussianBlurProbability, setGaussianBlurProbability] = useLocalStorage<number>("gaussianBlurProbability", 0.5);
  
    const [enableHorizontalFlip, setEnableHorizontalFlip] = useLocalStorage<boolean>("enableHorizontalFlip", false);
    const [enableVerticalFlip, setEnableVerticalFlip] = useLocalStorage<boolean>("enableVerticalFlip", false);
    const [enableColorJitter, setEnableColorJitter] = useLocalStorage<boolean>("enableColorJitter", false);
    const [enableRotation, setEnableRotation] = useLocalStorage<boolean>("enableRotation", false);
    const [enableRandomResizedCrop, setEnableRandomResizedCrop] = useLocalStorage<boolean>("enableRandomResizedCrop", false);
    const [enableRandomAffine, setEnableRandomAffine] = useLocalStorage<boolean>("enableRandomAffine", false);
    const [enableRandomGrayscale, setEnableRandomGrayscale] = useLocalStorage<boolean>("enableRandomGrayscale", false);
    const [enableGaussianBlur, setEnableGaussianBlur] = useLocalStorage<boolean>("enableGaussianBlur", false);
    const [enableNormalization, setEnableNormalization] = useLocalStorage<boolean>("enableNormalization", false);


    return {
        enableCropping,
        setEnableCropping,
        cropSize,
        setCropSize,
        enableResize,
        setEnableResize,
        resizeImageSize,
        setResizeImageSize,
        brightnessValue,
        setBrightnessValue,
        contrastValue,
        setContrastValue,
        saturationValue,
        setSaturationValue,
        hueValue,
        setHueValue,
        rotationMinValue,
        setRotationMinValue,
        rotationMaxValue,
        setRotationMaxValue,
        scaleMinValue,
        setScaleMinValue,
        scaleMaxValue,
        setScaleMaxValue,
        affineDegrees,
        setAffineDegrees,
        affineTranslateX,
        setAffineTranslateX,
        affineTranslateY,
        setAffineTranslateY,
        affineScaleX,
        setAffineScaleX,
        affineScaleY,
        setAffineScaleY,
        blurSigma,
        setBlurSigma,
        gaussianBlurKernel,
        setGaussianBlurKernel,
        horizontalFlipProbability,
        setHorizontalFlipProbability,
        verticalFlipProbability,
        setVerticalFlipProbability,
        colorJitterProbability,
        setColorJitterProbability,
        rotationProbability,
        setRotationProbability,
        randomResizedCropProbability,
        setRandomResizedCropProbability,
        randomAffineProbability,
        setRandomAffineProbability,
        randomGrayscaleProbability,
        setRandomGrayscaleProbability,
        gaussianBlurProbability,
        setGaussianBlurProbability,
        enableHorizontalFlip,
        setEnableHorizontalFlip,
        enableVerticalFlip,
        setEnableVerticalFlip,
        enableColorJitter,
        setEnableColorJitter,
        enableRotation,
        setEnableRotation,
        enableRandomResizedCrop,
        setEnableRandomResizedCrop,
        enableRandomAffine,
        setEnableRandomAffine,
        enableRandomGrayscale,
        setEnableRandomGrayscale,
        enableGaussianBlur,
        setEnableGaussianBlur,
        enableNormalization,
        setEnableNormalization,
    };

}

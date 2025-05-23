import React, { createContext, useContext } from "react";
import useLocalStorage from "@/hooks/useLocalStorage";

interface TransformationOptionsContextValue {
  enableCropping: boolean;
  setEnableCropping: (val: boolean) => void;
  cropSize: number;
  setCropSize: (val: number) => void;
  enableResize: boolean;
  setEnableResize: (val: boolean) => void;
  resizeImageSize: number;
  setResizeImageSize: (val: number) => void;
  brightnessValue: number;
  setBrightnessValue: (val: number) => void;
  contrastValue: number;
  setContrastValue: (val: number) => void;
  saturationValue: number;
  setSaturationValue: (val: number) => void;
  hueValue: number;
  setHueValue: (val: number) => void;
  rotationMinValue: number;
  setRotationMinValue: (val: number) => void;
  rotationMaxValue: number;
  setRotationMaxValue: (val: number) => void;
  scaleMinValue: number;
  setScaleMinValue: (val: number) => void;
  scaleMaxValue: number;
  setScaleMaxValue: (val: number) => void;
  affineDegrees: number;
  setAffineDegrees: (val: number) => void;
  affineTranslateX: number;
  setAffineTranslateX: (val: number) => void;
  affineTranslateY: number;
  setAffineTranslateY: (val: number) => void;
  affineScaleX: number;
  setAffineScaleX: (val: number) => void;
  affineScaleY: number;
  setAffineScaleY: (val: number) => void;
  blurSigma: number;
  setBlurSigma: (val: number) => void;
  gaussianBlurKernel: number;
  setGaussianBlurKernel: (val: number) => void;
  horizontalFlipProbability: number;
  setHorizontalFlipProbability: (val: number) => void;
  verticalFlipProbability: number;
  setVerticalFlipProbability: (val: number) => void;
  colorJitterProbability: number;
  setColorJitterProbability: (val: number) => void;
  rotationProbability: number;
  setRotationProbability: (val: number) => void;
  randomResizedCropProbability: number;
  setRandomResizedCropProbability: (val: number) => void;
  randomAffineProbability: number;
  setRandomAffineProbability: (val: number) => void;
  randomGrayscaleProbability: number;
  setRandomGrayscaleProbability: (val: number) => void;
  gaussianBlurProbability: number;
  setGaussianBlurProbability: (val: number) => void;
  enableHorizontalFlip: boolean;
  setEnableHorizontalFlip: (val: boolean) => void;
  enableVerticalFlip: boolean;
  setEnableVerticalFlip: (val: boolean) => void;
  enableColorJitter: boolean;
  setEnableColorJitter: (val: boolean) => void;
  enableRotation: boolean;
  setEnableRotation: (val: boolean) => void;
  enableRandomResizedCrop: boolean;
  setEnableRandomResizedCrop: (val: boolean) => void;
  enableRandomAffine: boolean;
  setEnableRandomAffine: (val: boolean) => void;
  enableRandomGrayscale: boolean;
  setEnableRandomGrayscale: (val: boolean) => void;
  enableGaussianBlur: boolean;
  setEnableGaussianBlur: (val: boolean) => void;
  enableNormalization: boolean;
  setEnableNormalization: (val: boolean) => void;
}

const TransformationOptionsContext = createContext<TransformationOptionsContextValue | undefined>(undefined);

export const TransformationOptionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [enableCropping, setEnableCropping] = useLocalStorage<boolean>("enableCropping", false);
  const [cropSize, setCropSize] = useLocalStorage<number>("cropSize", 512);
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
  const [affineScaleX, setAffineScaleX] = useLocalStorage<number>("affineScaleX", 0.8);
  const [affineScaleY, setAffineScaleY] = useLocalStorage<number>("affineScaleY", 1.2);
  const [blurSigma, setBlurSigma] = useLocalStorage<number>("blurSigma", 0.5);
  const [gaussianBlurKernel, setGaussianBlurKernel] = useLocalStorage<number>("gaussianBlurKernel", 5);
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

  return (
    <TransformationOptionsContext.Provider value={{
      enableCropping, setEnableCropping,
      cropSize, setCropSize,
      enableResize, setEnableResize,
      resizeImageSize, setResizeImageSize,
      brightnessValue, setBrightnessValue,
      contrastValue, setContrastValue,
      saturationValue, setSaturationValue,
      hueValue, setHueValue,
      rotationMinValue, setRotationMinValue,
      rotationMaxValue, setRotationMaxValue,
      scaleMinValue, setScaleMinValue,
      scaleMaxValue, setScaleMaxValue,
      affineDegrees, setAffineDegrees,
      affineTranslateX, setAffineTranslateX,
      affineTranslateY, setAffineTranslateY,
      affineScaleX, setAffineScaleX,
      affineScaleY, setAffineScaleY,
      blurSigma, setBlurSigma,
      gaussianBlurKernel, setGaussianBlurKernel,
      horizontalFlipProbability, setHorizontalFlipProbability,
      verticalFlipProbability, setVerticalFlipProbability,
      colorJitterProbability, setColorJitterProbability,
      rotationProbability, setRotationProbability,
      randomResizedCropProbability, setRandomResizedCropProbability,
      randomAffineProbability, setRandomAffineProbability,
      randomGrayscaleProbability, setRandomGrayscaleProbability,
      gaussianBlurProbability, setGaussianBlurProbability,
      enableHorizontalFlip, setEnableHorizontalFlip,
      enableVerticalFlip, setEnableVerticalFlip,
      enableColorJitter, setEnableColorJitter,
      enableRotation, setEnableRotation,
      enableRandomResizedCrop, setEnableRandomResizedCrop,
      enableRandomAffine, setEnableRandomAffine,
      enableRandomGrayscale, setEnableRandomGrayscale,
      enableGaussianBlur, setEnableGaussianBlur,
      enableNormalization, setEnableNormalization,
    }}>
      {children}
    </TransformationOptionsContext.Provider>
  );
};

export const useTransformationOptions = () => {
  const context = useContext(TransformationOptionsContext);
  if (!context) {
    throw new Error("useTransformationOptions must be used within a TransformationOptionsProvider");
  }
  return context;
};

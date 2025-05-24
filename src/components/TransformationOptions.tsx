import React from 'react';
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
// import useTransformationOptions from "../hooks/useTransformationOptions"
import { useTransformationOptions } from "@/components/context/TransformationOptionsContext";


export default function TransformationOptions() {
    const {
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

    } = useTransformationOptions();


  return (
    <form className="grid gap-4">
    <Accordion type="multiple" className="w-full">
      <AccordionItem value="cropping">
        <AccordionTrigger className="text-foreground">Cropping</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-cropping"
                checked={enableCropping}
                onCheckedChange={(checked) => setEnableCropping(checked)}
              />
              <Label htmlFor="enable-cropping" className="text-foreground">Enable Cropping</Label>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="crop-size" className="text-foreground">Crop Size</Label>
              <Input
                id="crop-size"
                type="number"
                value={cropSize}
                onChange={(e) => setCropSize(Number(e.target.value))}
                min={1}
                className="text-foreground"
              />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="resizing">
        <AccordionTrigger className="text-foreground">Resizing</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-resize"
                checked={enableResize}
                onCheckedChange={(checked) => setEnableResize(checked)}
              />
              <Label htmlFor="enable-resize" className="text-foreground">Enable Resize</Label>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="resize-image-size" className="text-foreground">Resize Image Size</Label>
              <Input
                id="resize-image-size"
                type="number"
                value={resizeImageSize}
                onChange={(e) => setResizeImageSize(Number(e.target.value))}
                min={1}
                className="text-foreground"
              />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="flip">
        <AccordionTrigger className="text-foreground">Flip</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-horizontal-flip"
                checked={enableHorizontalFlip}
                onCheckedChange={(checked) => setEnableHorizontalFlip(checked)}
              />
              <Label htmlFor="enable-horizontal-flip" className="text-foreground">
                Enable Horizontal Flip
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="horizontal-flip-probability"
                className="text-foreground"
              >
                Horizontal Flip Probability: {horizontalFlipProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="horizontal-flip-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[horizontalFlipProbability]}
                  onValueChange={(value) => setHorizontalFlipProbability(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={horizontalFlipProbability}
                  onChange={(e) => setHorizontalFlipProbability(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-vertical-flip"
                checked={enableVerticalFlip}
                onCheckedChange={(checked) => setEnableVerticalFlip(checked)}
              />
              <Label htmlFor="enable-vertical-flip" className="text-foreground">
                Enable Vertical Flip
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="vertical-flip-probability"
                className="text-foreground"
              >
                Vertical Flip Probability: {verticalFlipProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="vertical-flip-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[verticalFlipProbability]}
                  onValueChange={(value) => setVerticalFlipProbability(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={verticalFlipProbability}
                  onChange={(e) => setVerticalFlipProbability(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="color-jitter">
        <AccordionTrigger className="text-foreground">Color Jitter</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-color-jitter"
                checked={enableColorJitter}
                onCheckedChange={(checked) => setEnableColorJitter(checked)}
              />
              <Label htmlFor="enable-color-jitter" className="text-foreground">
                Enable Color Jitter
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="color-jitter-probability"
                className="text-foreground"
              >
                Probability: {colorJitterProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="color-jitter-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[colorJitterProbability]}
                  onValueChange={(value) => setColorJitterProbability(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={colorJitterProbability}
                  onChange={(e) => setColorJitterProbability(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="brightness" className="text-foreground">
                Brightness: {brightnessValue.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="brightness"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[brightnessValue]}
                  onValueChange={(value) => setBrightnessValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={brightnessValue}
                  onChange={(e) => setBrightnessValue(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="contrast" className="text-foreground">
                Contrast: {contrastValue.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="contrast"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[contrastValue]}
                  onValueChange={(value) => setContrastValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={contrastValue}
                  onChange={(e) => setContrastValue(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="saturation" className="text-foreground">
                Saturation: {saturationValue.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="saturation"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[saturationValue]}
                  onValueChange={(value) => setSaturationValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={saturationValue}
                  onChange={(e) => setSaturationValue(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hue" className="text-foreground">
                Hue: {hueValue.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="hue"
                  min={0}
                  max={0.5}
                  step={0.01}
                  value={[hueValue]}
                  onValueChange={(value) => setHueValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={hueValue}
                  onChange={(e) => setHueValue(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={0.5}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="rotation">
        <AccordionTrigger className="text-foreground">Rotation</AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-rotation"
                checked={enableRotation}
                onCheckedChange={(checked) => setEnableRotation(checked)}
              />
              <Label htmlFor="enable-rotation" className="text-foreground">
                Enable Rotation
              </Label>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="rotation-probability" className="text-foreground">
                Probability: {rotationProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="rotation-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[rotationProbability]}
                  onValueChange={(value) => setRotationProbability(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={rotationProbability}
                  onChange={(e) => setRotationProbability(Number(e.target.value))}
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="rotation-min-degrees"
                className="text-foreground"
              >
                Min Rotation Degrees: {rotationMinValue}°
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="rotation-min-degrees"
                  min={-180}
                  max={0}
                  step={1}
                  value={[rotationMinValue]}
                  onValueChange={(value) => setRotationMinValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={rotationMinValue}
                  onChange={(e) => setRotationMinValue(Number(e.target.value))}
                  step={1}
                  min={-180}
                  max={0}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="rotation-max-degrees"
                className="text-foreground"
              >
                Max Rotation Degrees: {rotationMaxValue}°
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="rotation-max-degrees"
                  min={0}
                  max={360}
                  step={1}
                  value={[rotationMaxValue]}
                  onValueChange={(value) => setRotationMaxValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={rotationMaxValue}
                  onChange={(e) => setRotationMaxValue(Number(e.target.value))}
                  step={1}
                  min={0}
                  max={360}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="random-resized-crop">
        <AccordionTrigger className="text-foreground">
          Random Resized Crop
        </AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-random-resized-crop"
                checked={enableRandomResizedCrop}
                onCheckedChange={(checked) => setEnableRandomResizedCrop(checked)}
              />
              <Label
                htmlFor="enable-random-resized-crop"
                className="text-foreground"
              >
                Enable Random Resized Crop
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="random-resized-crop-probability"
                className="text-foreground"
              >
                Probability: {randomResizedCropProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="random-resized-crop-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[randomResizedCropProbability]}
                  onValueChange={(value) =>
                    setRandomResizedCropProbability(value[0])
                  }
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={randomResizedCropProbability}
                  onChange={(e) =>
                    setRandomResizedCropProbability(Number(e.target.value))
                  }
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="resized-crop-scale-min"
                className="text-foreground"
              >
                Scale Min: {scaleMinValue.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="resized-crop-scale-min"
                  min={0.08}
                  max={1}
                  step={0.01}
                  value={[scaleMinValue]}
                  onValueChange={(value) => setScaleMinValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={scaleMinValue}
                  onChange={(e) => setScaleMinValue(Number(e.target.value))}
                  step={0.01}
                  min={0.08}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="resized-crop-scale-max"
                className="text-foreground"
              >
                Scale Max: {scaleMaxValue.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="resized-crop-scale-max"
                  min={0.08}
                  max={1}
                  step={0.01}
                  value={[scaleMaxValue]}
                  onValueChange={(value) => setScaleMaxValue(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={scaleMaxValue}
                  onChange={(e) => setScaleMaxValue(Number(e.target.value))}
                  step={0.01}
                  min={0.08}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="random-affine">
        <AccordionTrigger className="text-foreground">
          Random Affine
        </AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-random-affine"
                checked={enableRandomAffine}
                onCheckedChange={(checked) => setEnableRandomAffine(checked)}
              />
              <Label htmlFor="enable-random-affine" className="text-foreground">
                Enable Random Affine
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="random-affine-probability"
                className="text-foreground"
              >
                Probability: {randomAffineProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="random-affine-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[randomAffineProbability]}
                  onValueChange={(value) => setRandomAffineProbability(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={randomAffineProbability}
                  onChange={(e) =>
                    setRandomAffineProbability(Number(e.target.value))
                  }
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="affine-degrees" className="text-foreground">
                Degrees: {affineDegrees}°
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="affine-degrees"
                  min={0}
                  max={180}
                  step={1}
                  value={[affineDegrees]}
                  onValueChange={(value) => setAffineDegrees(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={affineDegrees}
                  onChange={(e) => setAffineDegrees(Number(e.target.value))}
                  step={1}
                  min={0}
                  max={180}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="affine-translate-x"
                className="text-foreground"
              >
                Translate X: {affineTranslateX.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="affine-translate-x"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[affineTranslateX]}
                  onValueChange={(value) => setAffineTranslateX(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={affineTranslateX}
                  onChange={(e) =>
                    setAffineTranslateX(Number(e.target.value))
                  }
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="affine-translate-y"
                className="text-foreground"
              >
                Translate Y: {affineTranslateY.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="affine-translate-y"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[affineTranslateY]}
                  onValueChange={(value) => setAffineTranslateY(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={affineTranslateY}
                  onChange={(e) =>
                    setAffineTranslateY(Number(e.target.value))
                  }
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="affine-scale-x"
                className="text-foreground"
              >
                Scale X: {affineScaleX.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="affine-scale-x"
                  min={0.5}
                  max={1.5}
                  step={0.01}
                  value={[affineScaleX]}
                  onValueChange={(value) => setAffineScaleX(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={affineScaleX}
                  onChange={(e) => setAffineScaleX(Number(e.target.value))}
                  step={0.01}
                  min={0.5}
                  max={1.5}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="affine-scale-y"
                className="text-foreground"
              >
                Scale Y: {affineScaleY.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="affine-scale-y"
                  min={0.5}
                  max={1.5}
                  step={0.01}
                  value={[affineScaleY]}
                  onValueChange={(value) => setAffineScaleY(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={affineScaleY}
                  onChange={(e) => setAffineScaleY(Number(e.target.value))}
                  step={0.01}
                  min={0.5}
                  max={1.5}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="grayscale-blur">
        <AccordionTrigger className="text-foreground">
          Grayscale &amp; Blur
        </AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-random-grayscale"
                checked={enableRandomGrayscale}
                onCheckedChange={(checked) => setEnableRandomGrayscale(checked)}
              />
              <Label
                htmlFor="enable-random-grayscale"
                className="text-foreground"
              >
                Enable Random Grayscale
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="random-grayscale-probability"
                className="text-foreground"
              >
                Grayscale Probability: {randomGrayscaleProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="random-grayscale-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[randomGrayscaleProbability]}
                  onValueChange={(value) =>
                    setRandomGrayscaleProbability(value[0])
                  }
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={randomGrayscaleProbability}
                  onChange={(e) =>
                    setRandomGrayscaleProbability(Number(e.target.value))
                  }
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-gaussian-blur"
                checked={enableGaussianBlur}
                onCheckedChange={(checked) => setEnableGaussianBlur(checked)}
              />
              <Label htmlFor="enable-gaussian-blur" className="text-foreground">
                Enable Gaussian Blur
              </Label>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="gaussian-blur-probability"
                className="text-foreground"
              >
                Gaussian Blur Probability: {gaussianBlurProbability.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="gaussian-blur-probability"
                  min={0}
                  max={1}
                  step={0.01}
                  value={[gaussianBlurProbability]}
                  onValueChange={(value) =>
                    setGaussianBlurProbability(value[0])
                  }
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={gaussianBlurProbability}
                  onChange={(e) =>
                    setGaussianBlurProbability(Number(e.target.value))
                  }
                  step={0.01}
                  min={0}
                  max={1}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label
                htmlFor="gaussian-blur-kernel"
                className="text-foreground"
              >
                Gaussian Blur Kernel (must be odd)
              </Label>
              <Input
                id="gaussian-blur-kernel"
                type="number"
                value={gaussianBlurKernel}
                onChange={(e) => {
                  let value = Number(e.target.value);
                  // Ensure the value is odd and at least 3
                  if (value % 2 === 0) {
                    value = value + 1;
                  }
                  value = Math.max(3, value); // Minimum of 3
                  setGaussianBlurKernel(value);
                }}
                min={3}
                step={2}
                className="text-foreground"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="gaussian-blur-sigma" className="text-foreground">
                Gaussian Blur Sigma: {blurSigma.toFixed(2)}
              </Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="gaussian-blur-sigma"
                  min={0.1}
                  max={5.0}
                  step={0.1}
                  value={[blurSigma]}
                  onValueChange={(value) => setBlurSigma(value[0])}
                  className="flex-grow"
                />
                <Input
                  type="number"
                  value={blurSigma}
                  onChange={(e) => setBlurSigma(Number(e.target.value))}
                  step={0.1}
                  min={0.1}
                  max={5.0}
                  className="w-20 text-foreground"
                />
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="normalization">
        <AccordionTrigger className="text-foreground">
          Normalization
        </AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-normalization"
                checked={enableNormalization}
                onCheckedChange={(checked) => setEnableNormalization(checked)}
              />
              <Label htmlFor="enable-normalization" className="text-foreground">
                Enable Normalization
              </Label>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </form>
// </div>
  );
}

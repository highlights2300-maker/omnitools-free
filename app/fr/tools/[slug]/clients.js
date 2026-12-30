// Registry of the interactive part of every tool, so the French pages reuse the very same components as the English ones.
// tests/i18n.test.mjs checks that this lists every tool folder.
import AgeCalculatorClient from "../../../tools/age-calculator/AgeCalculatorClient";
import AudioConverterClient from "../../../tools/audio-converter/AudioConverterClient";
import AudioNoiseRemoverClient from "../../../tools/audio-noise-remover/AudioNoiseRemoverClient";
import AudioTranscriberClient from "../../../tools/audio-transcriber/AudioTranscriberClient";
import BackgroundRemoverClient from "../../../tools/background-remover/BackgroundRemoverClient";
import BusinessCardDesignerClient from "../../../tools/business-card-designer/BusinessCardDesignerClient";
import ColorPickerConverterClient from "../../../tools/color-picker-converter/ColorPickerConverterClient";
import ContractTemplateClient from "../../../tools/contract-template-kit/ContractTemplateClient";
import CountdownTimerStopwatchClient from "../../../tools/countdown-timer-stopwatch/CountdownTimerStopwatchClient";
import CsvJsonConverterClient from "../../../tools/csv-json-converter/CsvJsonConverterClient";
import ESignatureClient from "../../../tools/e-signature-pad/ESignatureClient";
import FileArchiverClient from "../../../tools/file-archiver/FileArchiverClient";
import GifMakerClient from "../../../tools/gif-maker/GifMakerClient";
import HashGeneratorClient from "../../../tools/hash-generator/HashGeneratorClient";
import ImageCompressorClient from "../../../tools/image-compressor/ImageCompressorClient";
import ImageCropperClient from "../../../tools/image-cropper/ImageCropperClient";
import ImageFormatConverterClient from "../../../tools/image-format-converter/ImageFormatConverterClient";
import ImageToPdfClient from "../../../tools/image-to-pdf/ImageToPdfClient";
import InvoiceGeneratorClient from "../../../tools/invoice-generator/InvoiceGeneratorClient";
import JsonFormatterClient from "../../../tools/json-formatter/JsonFormatterClient";
import LoremIpsumGeneratorClient from "../../../tools/lorem-ipsum-generator/LoremIpsumGeneratorClient";
import MemeGeneratorClient from "../../../tools/meme-generator/MemeGeneratorClient";
import PasswordGeneratorClient from "../../../tools/password-generator/PasswordGeneratorClient";
import PdfCompressorClient from "../../../tools/pdf-compressor/PdfCompressorClient";
import PdfMergerClient from "../../../tools/pdf-merger/PdfMergerClient";
import PdfOrganizerClient from "../../../tools/pdf-organizer/PdfOrganizerClient";
import PdfSplitterClient from "../../../tools/pdf-splitter/PdfSplitterClient";
import PdfWatermarkerClient from "../../../tools/pdf-watermarker/PdfWatermarkerClient";
import PercentageCalculatorClient from "../../../tools/percentage-calculator/PercentageCalculatorClient";
import PhotoCollageClient from "../../../tools/photo-collage-maker/PhotoCollageClient";
import ProposalBuilderClient from "../../../tools/proposal-builder/ProposalBuilderClient";
import QrCodeGeneratorClient from "../../../tools/qr-code-generator/QrCodeGeneratorClient";
import QuoteBuilderClient from "../../../tools/quote-builder/QuoteBuilderClient";
import ReceiptGeneratorClient from "../../../tools/receipt-generator/ReceiptGeneratorClient";
import ScreenRecorderClient from "../../../tools/screen-recorder/ScreenRecorderClient";
import TextCaseConverterClient from "../../../tools/text-case-converter/TextCaseConverterClient";
import TextDiffCheckerClient from "../../../tools/text-diff-checker/TextDiffCheckerClient";
import TextToSpeechClient from "../../../tools/text-to-speech/TextToSpeechClient";
import TimesheetCalculatorClient from "../../../tools/timesheet-calculator/TimesheetCalculatorClient";
import TipCalculatorClient from "../../../tools/tip-calculator/TipCalculatorClient";
import TypingSpeedTestClient from "../../../tools/typing-speed-test/TypingSpeedTestClient";
import UnitConverterClient from "../../../tools/unit-converter/UnitConverterClient";
import VideoSlideshowMakerClient from "../../../tools/video-slideshow-maker/VideoSlideshowMakerClient";
import VideoTrimmerClient from "../../../tools/video-trimmer/VideoTrimmerClient";
import WordCounterClient from "../../../tools/word-counter/WordCounterClient";

export const TOOL_CLIENTS = {
  "age-calculator": AgeCalculatorClient,
  "audio-converter": AudioConverterClient,
  "audio-noise-remover": AudioNoiseRemoverClient,
  "audio-transcriber": AudioTranscriberClient,
  "background-remover": BackgroundRemoverClient,
  "business-card-designer": BusinessCardDesignerClient,
  "color-picker-converter": ColorPickerConverterClient,
  "contract-template-kit": ContractTemplateClient,
  "countdown-timer-stopwatch": CountdownTimerStopwatchClient,
  "csv-json-converter": CsvJsonConverterClient,
  "e-signature-pad": ESignatureClient,
  "file-archiver": FileArchiverClient,
  "gif-maker": GifMakerClient,
  "hash-generator": HashGeneratorClient,
  "image-compressor": ImageCompressorClient,
  "image-cropper": ImageCropperClient,
  "image-format-converter": ImageFormatConverterClient,
  "image-to-pdf": ImageToPdfClient,
  "invoice-generator": InvoiceGeneratorClient,
  "json-formatter": JsonFormatterClient,
  "lorem-ipsum-generator": LoremIpsumGeneratorClient,
  "meme-generator": MemeGeneratorClient,
  "password-generator": PasswordGeneratorClient,
  "pdf-compressor": PdfCompressorClient,
  "pdf-merger": PdfMergerClient,
  "pdf-organizer": PdfOrganizerClient,
  "pdf-splitter": PdfSplitterClient,
  "pdf-watermarker": PdfWatermarkerClient,
  "percentage-calculator": PercentageCalculatorClient,
  "photo-collage-maker": PhotoCollageClient,
  "proposal-builder": ProposalBuilderClient,
  "qr-code-generator": QrCodeGeneratorClient,
  "quote-builder": QuoteBuilderClient,
  "receipt-generator": ReceiptGeneratorClient,
  "screen-recorder": ScreenRecorderClient,
  "text-case-converter": TextCaseConverterClient,
  "text-diff-checker": TextDiffCheckerClient,
  "text-to-speech": TextToSpeechClient,
  "timesheet-calculator": TimesheetCalculatorClient,
  "tip-calculator": TipCalculatorClient,
  "typing-speed-test": TypingSpeedTestClient,
  "unit-converter": UnitConverterClient,
  "video-slideshow-maker": VideoSlideshowMakerClient,
  "video-trimmer": VideoTrimmerClient,
  "word-counter": WordCounterClient,
};

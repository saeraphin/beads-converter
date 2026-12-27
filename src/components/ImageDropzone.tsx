import { Text } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useWindowEvent } from "@mantine/hooks";
import { useTranslation } from "react-i18next";
import { imageFormats } from "../data/imageFormats";

interface ImageDropzoneProps {
  title: string;
  loading: boolean;
  onFile: (file: File) => void;
}

/** Takes one image by click, drop or paste. The receiver checks the format. */
export function ImageDropzone({ title, loading, onFile }: ImageDropzoneProps) {
  const { t } = useTranslation();
  const handleFirst = (files: (File | null)[]) => {
    const [file] = files;
    if (file && !loading) onFile(file);
  };

  useWindowEvent("paste", (event) => handleFirst(Array.from(event.clipboardData?.files ?? [])));

  return (
    <Dropzone
      accept={Object.keys(imageFormats)}
      multiple={false}
      loading={loading}
      onDrop={handleFirst}
      onReject={(rejections) => handleFirst(rejections.map(({ file }) => file))}
      aria-label={title}
    >
      <Text fw="bold" size="lg">
        {title}
      </Text>
      <Text size="sm" c="dimmed">
        {t("home.dropHint")}
      </Text>
    </Dropzone>
  );
}

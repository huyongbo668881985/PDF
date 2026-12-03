import {
  Combine,
  FileText,
  Globe,
  Image as ImageIcon,
  Scissors,
  Stamp,
} from "lucide-react";
import type { ToolConfig } from "@/lib/i18n";

export function ToolIcon({
  name,
  className = "h-5 w-5",
}: {
  name: ToolConfig["icon"];
  className?: string;
}) {
  switch (name) {
    case "merge":
      return <Combine className={className} />;
    case "split":
      return <Scissors className={className} />;
    case "image":
      return <ImageIcon className={className} />;
    case "stamp":
      return <Stamp className={className} />;
    case "fileText":
      return <FileText className={className} />;
    case "globe":
      return <Globe className={className} />;
  }
}

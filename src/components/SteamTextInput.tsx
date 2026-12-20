import { KeyboardEvent } from "react";
import { TextField } from "@decky/ui";

interface SteamTextInputProps {
  value: string;
  placeholder?: string;
  password?: boolean;
  focusOnMount?: boolean;
  className?: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
}

/**
 * Wrapper around SteamOS's native @decky/ui TextField so every text input
 * (folder rename, API key, search bars, note editor, image URL) is natively
 * gamepad-focusable and automatically opens Steam's Virtual Keyboard (OSK)
 * on controller A press or touchscreen tap.
 */
export function SteamTextInput({
  value,
  placeholder,
  password = false,
  focusOnMount = false,
  className = "",
  onChange,
  onEnter,
}: SteamTextInputProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onEnter) {
      onEnter();
    }
  };

  if (TextField) {
    return (
      <div className={`bento-steam-textfield${className ? ` ${className}` : ""}`}>
        <TextField
          value={value}
          placeholder={placeholder}
          bIsPassword={password}
          focusOnMount={focusOnMount}
          onChange={(e) => onChange(e?.target?.value ?? "")}
          onKeyDown={handleKeyDown}
        />
      </div>
    );
  }

  return (
    <input
      type={password ? "password" : "text"}
      className={`bento-picker-search${className ? ` ${className}` : ""}`}
      value={value}
      placeholder={placeholder}
      autoFocus={focusOnMount}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
    />
  );
}

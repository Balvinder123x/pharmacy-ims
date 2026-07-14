import { useRef, useState } from 'react';

/** Shows the existing image (if any) and previews a newly chosen file. */
export function ImagePicker({ currentUrl, onSelect }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    onSelect(file);
  };

  const shown = preview || currentUrl;

  return (
    <div className="flex items-center gap-4">
      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {shown ? (
          <img src={shown} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-lg text-slate-300">℞</span>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          {shown ? 'Replace image' : 'Upload image'}
        </button>
        <p className="mt-1 text-xs text-slate-400">PNG, JPG or WEBP, up to 2 MB</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleChange}
        className="hidden"
      />
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Trash2, RefreshCw, Image as ImageIcon, Check, X, Sparkles } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useToast } from '../../store/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatDateDisplay } from '../../utils/formatters';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const VisionBoardPage = () => {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/vision-board');
      setBoard(data.data.visionBoard || null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load vision board.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a PNG, JPG, JPEG, or WEBP image.', 'error');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      showToast('Image exceeds the 10 MB maximum file size.', 'error');
      e.target.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('image', selectedFile);

    setUploading(true);
    try {
      const method = board ? 'put' : 'post';
      const { data } = await api[method]('/vision-board', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBoard(data.data.visionBoard);
      clearSelection();
      window.dispatchEvent(new CustomEvent('vision-board-updated'));
      showToast(board ? 'Vision board replaced.' : 'Vision board uploaded!');
    } catch (err) {
      showToast(getErrorMessage(err, 'Upload failed. Please try again.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete('/vision-board');
      setBoard(null);
      setConfirmDeleteOpen(false);
      window.dispatchEvent(new CustomEvent('vision-board-updated'));
      showToast('Vision board deleted.');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete vision board.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#6A2931] font-medium">
            Visual Inspiration
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#531B24] mt-1">
            Vision Board
          </h1>
          <p className="text-sm text-[#6E585B] mt-1 max-w-2xl">
            Create your vision board externally in Canva or any design tool, then upload it
            here to keep your goals front and centre every day.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors shadow-sm cursor-pointer"
          >
            {board ? <RefreshCw className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
            <span>{board ? 'Replace Vision Board' : 'Upload Vision Board'}</span>
          </button>

          <Link
            to="/dashboard?welcome=1"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C6B7A2] bg-[#E7D8C3] hover:bg-[#531B24] hover:text-[#F3ECE2] text-[#531B24] text-sm font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Preview Welcome Screen</span>
          </Link>

          {board && !selectedFile && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C6B7A2] bg-[#FAF6F0] hover:bg-[#E7D8C3] text-[#531B24] text-sm font-medium transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Pending Upload Preview Banner */}
      {selectedFile && previewUrl && (
        <div className="bg-[#E7D8C3]/70 border border-[#6A2931]/40 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#531B24]">
              Previewing: {selectedFile.name}
            </p>
            <p className="text-xs text-[#6E585B] mt-0.5">
              {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &middot; Click Save Vision
              Board to apply.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={clearSelection}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C6B7A2] bg-[#FAF6F0] text-xs font-medium text-[#531B24] hover:bg-[#F3ECE2]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-xs font-medium disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Save Vision Board'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Canvas Area */}
      <section className="bg-[#FAF6F0] border border-[#C6B7A2]/70 rounded-3xl p-4 sm:p-6 shadow-xs">
        {loading ? (
          <LoadingSpinner label="Loading your vision board..." />
        ) : previewUrl || board?.imageUrl ? (
          <div className="space-y-3">
            <div className="w-full rounded-2xl bg-[#F3ECE2] border border-[#C6B7A2]/50 overflow-hidden flex items-center justify-center p-2 sm:p-4 min-h-[360px] max-h-[76vh]">
              <img
                src={previewUrl || board.imageUrl}
                alt="Personal Vision Board"
                className="w-full h-full max-h-[70vh] object-contain rounded-xl"
              />
            </div>

            {board && !previewUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E585B] px-1">
                <span>File: {board.originalFileName}</span>
                <span>Uploaded on {formatDateDisplay(board.uploadedAt)}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="py-16 px-6 text-center flex flex-col items-center justify-center rounded-2xl bg-[#F3ECE2]/70 border border-dashed border-[#C6B7A2]">
            <div className="w-14 h-14 rounded-2xl bg-[#E7D8C3] flex items-center justify-center text-[#531B24] mb-4">
              <ImageIcon className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#531B24] mb-2">
              Your vision canvas awaits
            </h2>
            <p className="text-sm text-[#6E585B] max-w-md leading-relaxed mb-6">
              Design your 2027 vision board in Canva, Figma, or any collage tool, export it as
              PNG, JPG, or WEBP (up to 10 MB), and upload it here. It will also appear on your
              Dashboard.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#531B24] hover:bg-[#6A2931] text-[#F3ECE2] text-sm font-medium transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Vision Board</span>
            </button>
          </div>
        )}
      </section>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete Vision Board"
        message="Are you sure you want to remove your vision board image? You can always upload a new one later."
        confirmLabel="Delete Image"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};

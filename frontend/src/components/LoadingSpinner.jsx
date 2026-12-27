export const LoadingSpinner = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-16 gap-3">
    <div className="w-8 h-8 rounded-full border-2 border-[#E7D8C3] border-t-[#531B24] animate-spin" />
    <p className="text-sm text-[#6E585B]">{label}</p>
  </div>
);

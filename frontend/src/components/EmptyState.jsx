export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl bg-[#F3ECE2]/70 border border-dashed border-[#C6B7A2]">
    {Icon && (
      <div className="w-11 h-11 rounded-full bg-[#E7D8C3] flex items-center justify-center mb-3 text-[#6A2931]">
        <Icon className="w-5 h-5" />
      </div>
    )}
    <h4 className="text-lg font-semibold text-[#531B24] mb-1">{title}</h4>
    {description && (
      <p className="text-sm text-[#6E585B] max-w-sm leading-relaxed mb-4">{description}</p>
    )}
    {action}
  </div>
);

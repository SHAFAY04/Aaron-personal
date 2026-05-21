type LoaderProps = {
  fullScreen?: boolean;
  className?: string;
};

const Loader = ({ fullScreen = true, className = "" }: LoaderProps) => {
  return (
    <div className={`${fullScreen ? "min-h-screen bg-white" : ""} flex items-center justify-center ${className}`}>
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
};

export default Loader;
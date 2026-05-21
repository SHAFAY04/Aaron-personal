import Images from "../../assets/images/Images";
import {Button} from "@/components/ui";

interface CollapseButtonProps {
  onClick: () => void;
}

export default function CollapseButton({ onClick }: CollapseButtonProps) {
  return (
    <Button
      onClick={onClick}
      className="w-8 h-8 md:w-10 md:h-10 bg-white rounded-full shadow-md hover:bg-secondary"
    >
      <img style={{ filter: "brightness(.5)" }} src={Images.Collapse} width={20} height={15} alt="Collapse" className="w-4 h-4 md:w-5 md:h-4" />
    </Button>
  );
}

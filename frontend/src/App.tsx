import { RouterProvider } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import Providers from "@/app/Providers";
import { router } from "@/app/router";

function App() {
  return (
      <Providers>
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          draggable
          pauseOnHover
          pauseOnFocusLoss={false}
          theme="light"
        />
        <RouterProvider router={router} />
      </Providers>
  );
}

export default App;

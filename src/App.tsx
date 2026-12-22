import { Build } from "@/components/build"
import { Details } from "@/components/details"
import { Footer } from "@/components/footer"
import { Light } from "@/components/light"
import { Nav } from "@/components/nav"
import { Questions } from "@/components/questions"
import { Story } from "@/components/story"
import { useSite } from "@/lib/use-site"

export default function App() {
  useSite()
  return (
    <>
      <a href="#main" className="skip type-body">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Story />
        <Details />
        <Light />
        <Build />
        <Questions />
      </main>
      <Footer />
    </>
  )
}

import { ReactNode } from "react"
import { catalog } from "./catalog"
import { MoreFeatures } from "./more"

const items = catalog.map(({ href, category, title }) => ({
  href,
  category,
  title,
}))

const Layout = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <MoreFeatures items={items} />
  </>
)

export default Layout

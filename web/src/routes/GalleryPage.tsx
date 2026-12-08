import { Outlet } from "@tanstack/react-router";
import { useModel } from "../data";
import { galleryPhotoRoute } from "../router";
import { PeopleRow } from "../components/PeopleRow";
import { PhotoGrid } from "../components/PhotoGrid";
import { Lightbox } from "../components/Lightbox";
import { EVENT } from "../event";

export function GalleryPage() {
  const m = useModel();
  return (
    <main className="main">
      {/* the brand in the header says it visually; this gives the page its main heading */}
      <h1 className="sr-only">Photos from {EVENT.title}</h1>
      <PeopleRow />
      <PhotoGrid photos={m.photos} />
      <Outlet />
    </main>
  );
}

export function GalleryPhoto() {
  const m = useModel();
  const { photoId } = galleryPhotoRoute.useParams();
  return <Lightbox photoId={photoId} list={m.photos} />;
}

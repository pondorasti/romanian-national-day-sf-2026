import { Outlet } from "@tanstack/react-router";
import { photosOf, useModel } from "../data";
import { personPhotoRoute, personRoute } from "../router";
import { Face, nameOf } from "../components/people";
import { PhotoGrid } from "../components/PhotoGrid";
import { Lightbox } from "../components/Lightbox";
import { count } from "../format";

export function PersonPage() {
  const m = useModel();
  const { personId } = personRoute.useParams();
  const person = m.personById.get(personId)!;
  const photos = photosOf(m, personId);
  return (
    <main className="main">
      <section className="person">
        <Face person={person} />
        <div>
          <h1 className="person-name">{nameOf(person) ?? "Photos of this guest"}</h1>
          <p className="person-sub">{count(photos.length, "photo")}</p>
        </div>
      </section>
      <PhotoGrid photos={photos} />
      <Outlet />
    </main>
  );
}

export function PersonPhoto() {
  const m = useModel();
  const { personId, photoId } = personPhotoRoute.useParams();
  return <Lightbox photoId={photoId} list={photosOf(m, personId)} highlight={personId} />;
}

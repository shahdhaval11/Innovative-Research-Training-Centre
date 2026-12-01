// What the public gallery pages receive: only the fields the website shows.
export type GalleryAlbum = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
};

export type GalleryMedia = {
  id: string;
  type: "image" | "video";
  url: string;
};

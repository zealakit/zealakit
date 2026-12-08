import { Link, useParams } from "react-router";

const FeatureADetail = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div>
      <h1>Feature A detail {id ? `#${id}` : ""}</h1>
      <Link to="..">Back to list</Link>
    </div>
  );
};

export default FeatureADetail;

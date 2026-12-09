from app.features import RawObservation
from app.inference import predict_batch


if __name__ == "__main__":
    preds = predict_batch([RawObservation(tenure_months=12, monthly_spend=99.0)])
    print(preds)
